import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { InputWrapper } from './index';

describe('shared/ui/input-wrapper', () => {
  it('children[0] → label перед полем, children[1] — подпись после поля (слоты legacy)', () => {
    render(
      <InputWrapper wrappingTagClass="wrapper" inputClass="app_input" inputValue={1500000}>
        <label htmlFor="x">Название поля</label>
        <small>подпись</small>
      </InputWrapper>,
    );
    const wrapper = screen.getByText('Название поля').parentElement as HTMLElement;
    expect(within(wrapper).getByDisplayValue('1 500 000')).toBeInTheDocument();
    expect(within(wrapper).getByText('подпись')).toBeInTheDocument();
  });

  it('без children рендерит просто поле', () => {
    render(<InputWrapper wrappingTagClass="wrapper" inputClass="app_input" inputValue={0} disabled={true} />);
    const input = screen.getByRole('textbox');
    expect(input).toBeDisabled();
  });
});
