// Reads Mapbox Vector Tiles (github.com/mapbox/vector-tile-spec, version 2):
// just enough of the format to draw lines and areas, so the map needs no
// dependency. Only the layers asked for are decoded.

export type TileValue = string | number | boolean

export interface TileFeature {
  layer: string
  kind: 'point' | 'line' | 'polygon'
  properties: Record<string, TileValue>
  /** Flat x,y pairs per part, as shares of the tile (a little outside 0..1 at its edges). */
  parts: number[][]
}

const decoder = new TextDecoder()
const KINDS = [undefined, 'point', 'line', 'polygon'] as const

/** A protobuf message: calls back with each field's number, ready to be read or skipped. */
class Reader {
  at: number
  constructor(
    readonly bytes: Uint8Array,
    start = 0,
    readonly end = bytes.length,
  ) {
    this.at = start
  }

  varint(): number {
    let value = 0
    let scale = 1
    for (let i = 0; i < 10; i++) {
      if (this.at >= this.end) throw new Error('map tile ends early')
      const byte = this.bytes[this.at++]!
      value += (byte & 0x7f) * scale
      if (byte < 0x80) return value
      scale *= 128
    }
    throw new Error('map tile holds a number that never ends')
  }

  /** The sub-message or bytes at the cursor, which moves past it. */
  chunk(): Reader {
    const length = this.varint()
    const start = this.at
    if (start + length > this.end) throw new Error('map tile ends early')
    this.at += length
    return new Reader(this.bytes, start, start + length)
  }

  text(): string {
    const part = this.chunk()
    return decoder.decode(part.bytes.subarray(part.at, part.end))
  }

  skip(wire: number): void {
    if (wire === 0) this.varint()
    else if (wire === 1) this.at += 8
    else if (wire === 2) this.chunk()
    else if (wire === 5) this.at += 4
    else throw new Error('not a map tile')
  }

  each(read: (field: number, wire: number) => boolean): void {
    while (this.at < this.end) {
      const tag = this.varint()
      const wire = tag & 7
      if (!read(Math.floor(tag / 8), wire)) this.skip(wire)
    }
  }
}

const zigzag = (n: number) => (n % 2 ? -(n + 1) / 2 : n / 2)

function readValue(reader: Reader): TileValue {
  let value: TileValue = ''
  const view = new DataView(reader.bytes.buffer, reader.bytes.byteOffset)
  reader.each((field, wire) => {
    if (field === 1 && wire === 2) value = reader.text()
    else if (field === 2 && wire === 5) {
      value = view.getFloat32(reader.at, true)
      reader.at += 4
    } else if (field === 3 && wire === 1) {
      value = view.getFloat64(reader.at, true)
      reader.at += 8
    } else if ((field === 4 || field === 5) && wire === 0) value = reader.varint()
    else if (field === 6 && wire === 0) value = zigzag(reader.varint())
    else if (field === 7 && wire === 0) value = reader.varint() === 1
    else return false
    return true
  })
  return value
}

function readParts(reader: Reader, extent: number, isPoint: boolean): number[][] {
  const parts: number[][] = []
  let x = 0
  let y = 0
  while (reader.at < reader.end) {
    const command = reader.varint()
    const id = command & 7
    if (id === 7) {
      const part = parts.at(-1)
      if (part) part.push(part[0]!, part[1]!)
      continue
    }
    for (let n = command >> 3; n > 0; n--) {
      x += zigzag(reader.varint())
      y += zigzag(reader.varint())
      if (id === 1 || isPoint) parts.push([])
      parts.at(-1)?.push(x / extent, y / extent)
    }
  }
  return parts
}

function readLayer(reader: Reader, layers: ReadonlySet<string>): TileFeature[] {
  let name = ''
  let extent = 4096
  const keys: string[] = []
  const values: TileValue[] = []
  const features: Reader[] = []
  reader.each((field, wire) => {
    if (field === 1 && wire === 2) {
      name = reader.text()
      // Not wanted: jump to the end rather than read it.
      if (!layers.has(name)) reader.at = reader.end
    } else if (field === 2 && wire === 2) features.push(reader.chunk())
    else if (field === 3 && wire === 2) keys.push(reader.text())
    else if (field === 4 && wire === 2) values.push(readValue(reader.chunk()))
    else if (field === 5 && wire === 0) extent = reader.varint()
    else return false
    return true
  })
  if (!layers.has(name)) return []

  return features.flatMap((feature) => {
    const properties: Record<string, TileValue> = {}
    let kind: TileFeature['kind'] | undefined
    let geometry: Reader | undefined
    feature.each((field, wire) => {
      if (field === 2 && wire === 2) {
        const tags = feature.chunk()
        while (tags.at < tags.end) {
          const key = keys[tags.varint()]
          const value = values[tags.varint()]
          if (key !== undefined && value !== undefined) properties[key] = value
        }
      } else if (field === 3 && wire === 0) kind = KINDS[feature.varint()]
      else if (field === 4 && wire === 2) geometry = feature.chunk()
      else return false
      return true
    })
    if (!kind || !geometry) return []
    return [{ layer: name, kind, properties, parts: readParts(geometry, extent, kind === 'point') }]
  })
}

export function readMapTile(bytes: Uint8Array, layers: ReadonlySet<string>): TileFeature[] {
  const out: TileFeature[] = []
  const reader = new Reader(bytes)
  reader.each((field, wire) => {
    if (field !== 3 || wire !== 2) return false
    out.push(...readLayer(reader.chunk(), layers))
    return true
  })
  return out
}
