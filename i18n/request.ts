import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { routing } from './routing';

/**
 * Загружает все namespace-файлы messages/<locale>/*.json и собирает их в один
 * объект, где ключ = имя файла (namespace). Это позволяет каждому пакету работ
 * добавлять свой файл (hero.json, nav.json, …) без правок общего файла.
 *
 * TODO(prod): на Vercel убедиться, что папка messages/ попадает в бандл, либо
 * перейти на статические импорты. Для `npm run dev` чтение с диска работает.
 */
function loadMessages(locale: string): Record<string, unknown> {
  const dir = join(process.cwd(), 'messages', locale);
  const messages: Record<string, unknown> = {};
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    const ns = file.replace(/\.json$/, '');
    messages[ns] = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  }
  return messages;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return { locale, messages: loadMessages(locale) };
});
