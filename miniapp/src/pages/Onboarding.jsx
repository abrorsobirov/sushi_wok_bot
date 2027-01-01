import { useState } from 'react';

const SLIDES = [
  ['/images/menu/set-losos.webp', 'Sizni ochlik qiynayaptimi?', 'Biz sushi va issiqqina woklarni tezkor yetkazamiz.'],
  ['/images/menu/pad-tay.webp', 'Bu qanday ishlaydi?', 'Tanlang, buyurtma bering va rohatlaning.'],
  ['/images/menu/imperator.webp', '10,000+ odam', 'allaqachon biz bilan.'],
];

export default function Onboarding({ onDone }) {
  const [index, setIndex] = useState(0);
  const [image, title, text] = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <div className="onboarding">
      <div className="slide" key={index}>
        <img src={image} alt="" />
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      <div className="dots">
        {SLIDES.map((slide, i) => <i key={slide[1]} className={i === index ? 'on' : ''} />)}
      </div>
      <button className="button wide" onClick={() => (last ? onDone() : setIndex(index + 1))}>
        {last ? 'Boshla' : 'Keyingi'}
      </button>
    </div>
  );
}
