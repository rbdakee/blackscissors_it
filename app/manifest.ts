import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Black Scissors',
    short_name: 'Black Scissors',
    description:
      'Unisex hair salon in Castellanza (VA), Italy, since 2008. Men\'s cuts, fades, beard, women\'s colour, balayage.',
    start_url: '/',
    display: 'standalone',
    background_color: '#121212',
    theme_color: '#121212',
    icons: [
      {
        src: '/assets/logo-cream.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  };
}
