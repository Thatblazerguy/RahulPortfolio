import { useEffect } from 'react';
import { startLiquidGlass } from '../../lib/liquid-glass/manager';
import '../../styles/liquid-glass.css';

/** Mounts the shared liquid-glass layer (see lib/liquid-glass/manager.ts). Renders nothing. */
export function LiquidGlass() {
  useEffect(() => startLiquidGlass(), []);
  return null;
}
