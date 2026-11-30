import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ConfirmDeleteDialog } from './ConfirmDeleteDialog'

afterEach(cleanup)

describe('ConfirmDeleteDialog', () => {
  it('only deletes once the phrase is typed exactly', () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDeleteDialog
        open
        onOpenChange={() => {}}
        title="Delete Kitchen permanently?"
        description="This can’t be undone."
        items={['Its name and settings']}
        phrase="Kitchen"
        actionLabel="Delete monitor and data"
        onConfirm={onConfirm}
      />,
    )
    const button = screen.getByRole('button', { name: 'Delete monitor and data' })
    const input = screen.getByLabelText(/To confirm, type/)
    expect(button.disabled).toBe(true)
    fireEvent.change(input, { target: { value: 'kitchen' } })
    expect(button.disabled).toBe(true)
    fireEvent.change(input, { target: { value: 'Kitchen' } })
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
