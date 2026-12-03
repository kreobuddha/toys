import './Faq.scss';
import type { ReactElement } from 'react';

export interface FaqItem {
  q: string;
  a: string;
}

interface FaqProps {
  items: readonly FaqItem[];
}

/** Questions that open one by one; the first starts open, as in the design. */
const Faq = ({ items }: FaqProps): ReactElement => {
  return (
    <div className="faq">
      {items.map((item, index) => (
        <details key={item.q} className="faq__item" open={index === 0}>
          <summary className="faq__question">{item.q}</summary>
          <p className="faq__answer">{item.a}</p>
        </details>
      ))}
    </div>
  );
};

export default Faq;
