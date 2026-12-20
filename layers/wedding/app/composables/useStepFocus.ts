import type { Ref } from 'vue'

/**
 * For a form that swaps its steps in place. The button that was pressed leaves
 * the page with its step, which drops focus to the top of the document and tells
 * a screen reader nothing. This moves focus to the first line of the new step:
 * whatever carries `data-step-start` and `tabindex="-1"`.
 */
export function useStepFocus(step: Ref<string>) {
  watch(step, () => document.querySelector<HTMLElement>('#main [data-step-start]')?.focus(), {
    flush: 'post',
  })
}
