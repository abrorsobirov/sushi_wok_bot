import { useState } from 'react';
import LanguageSwitch from '../components/LanguageSwitch.jsx';
import { t } from '../i18n.js';

const slides = () => [
  ['/images/menu/set-losos.webp', t('Sizni ochlik qiynayaptimi?'), t('Biz sushi va issiqqina woklarni tezkor yetkazamiz.')],
  ['/images/menu/pad-tay.webp', t('Bu qanday ishlaydi?'), t('Tanlang, buyurtma bering va rohatlaning.')],
  ['/images/menu/imperator.webp', t('10,000+ odam'), t('allaqachon biz bilan.')],
];

export default function Onboarding({ onDone, onLanguage }) {
  const all = slides();
  const [index, setIndex] = useState(0);
  const [image, title, text] = all[index];
  const last = index === all.length - 1;

  return (
    <div className="onboarding">
      <LanguageSwitch onChange={onLanguage} />
      <div className="slide" key={index}>
        <img src={image} alt="" />
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      <div className="dots">
        {all.map((slide, i) => <i key={slide[0]} className={i === index ? 'on' : ''} />)}
      </div>
      <button className="button wide" onClick={() => (last ? onDone() : setIndex(index + 1))}>
        {last ? t('Boshla') : t('Keyingi')}
      </button>
    </div>
  );
}
