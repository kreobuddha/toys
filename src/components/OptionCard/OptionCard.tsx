import './OptionCard.scss';
import type { ComponentProps, ReactElement } from 'react';
import clsx from 'clsx';
import Radio from '@components/Radio/Radio';

interface OptionCardProps {
  selected: boolean;
  title: string;
  hint?: string;
  /** Right-hand text, such as a price. */
  aside?: string;
  /** What the radio needs: its value and react-hook-form's registration. */
  radio: ComponentProps<typeof Radio>;
}

/** A radio button as a card: title, hint and an optional price. */
const OptionCard = ({ selected, title, hint, aside, radio }: OptionCardProps): ReactElement => {
  return (
    <label className={clsx('option-card', selected && 'option-card--selected')}>
      <Radio {...radio} />
      <span className="option-card__details">
        <span className="option-card__title">{title}</span>
        {hint && <span className="option-card__hint">{hint}</span>}
      </span>
      {aside && <span className="option-card__aside">{aside}</span>}
    </label>
  );
};

export default OptionCard;
