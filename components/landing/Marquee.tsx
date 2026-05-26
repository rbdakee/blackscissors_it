import { getTranslations } from 'next-intl/server';

export async function Marquee() {
  const t = await getTranslations('marquee');
  const words = t.raw('words') as string[];

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {words.map((word, i) => (
          <span key={`a-${i}`}>{word}</span>
        ))}
        {words.map((word, i) => (
          <span key={`b-${i}`}>{word}</span>
        ))}
      </div>
    </div>
  );
}
