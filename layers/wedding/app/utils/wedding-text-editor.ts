import type { Component, InjectionKey, ShallowRef } from 'vue'

/**
 * What draws the couple's stored text in place of plain words, given its
 * `field` and `text`. Nothing provides it here. A host may, for the couple
 * alone, and sets it to null whenever they are not editing.
 */
export const weddingTextEditor: InjectionKey<Readonly<ShallowRef<Component | null>>> =
  Symbol('wedding-text-editor')
