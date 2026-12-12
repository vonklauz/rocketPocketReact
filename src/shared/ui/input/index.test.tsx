import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Input, TextArea } from './index';

describe('shared/ui/input', () => {
  it('Input форматирует тысячи при показе (pattern=true по умолчанию)', () => {
    render(<Input name="estimate" value={1000000} />);
    expect(screen.getByDisplayValue('1 000 000')).toBeInTheDocument();
  });

  it('Input c pattern=false показывает значение без форматирования', () => {
    render(<Input name="name" value="Объект 1" pattern={false} />);
    expect(screen.getByDisplayValue('Объект 1')).toBeInTheDocument();
  });

  it('Input возвращает raw-значение (с пробелами-разделителями) в onChange — как в legacy', () => {
    const captured: string[] = [];
    render(<Input name="estimate" value={0} onChange={e => captured.push(e.target.value)} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '2 000' } });
    expect(captured).toEqual(['2 000']);
  });

  it('Input передаёт data-type', () => {
    render(<Input value={0} dataType="area" name="flats" />);
    expect(screen.getByRole('textbox').getAttribute('data-type')).toBe('area');
  });

  it('TextArea имеет placeholder/maxLength паритета', () => {
    render(<TextArea id="detailedDescription" placeholder="Краткое описание объекта" maxLength={1000} value="" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.getAttribute('placeholder')).toBe('Краткое описание объекта');
    expect(textarea.getAttribute('maxlength')).toBe('1000');
  });
});
