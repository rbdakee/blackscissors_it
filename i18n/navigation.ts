import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

// Локале-осознанные навигационные хелперы (Link, useRouter, usePathname, …)
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
