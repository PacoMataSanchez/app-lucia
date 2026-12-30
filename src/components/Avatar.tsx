const PARTS: Record<string, [string, string]> = {
  gato: ['#ff9d4d', '<path d="M22 44 26 14 46 30ZM78 44 74 14 54 30Z"/>'], conejo: ['#ffb3d1', '<ellipse cx="36" cy="22" rx="9" ry="22"/><ellipse cx="64" cy="22" rx="9" ry="22"/>'],
  oso: ['#c98a5b', '<circle cx="26" cy="32" r="13"/><circle cx="74" cy="32" r="13"/>'], rana: ['#5fce6e', '<circle cx="34" cy="32" r="14"/><circle cx="66" cy="32" r="14"/>'],
  zorro: ['#ff6b3d', '<path d="M16 48 20 10 48 32ZM84 48 80 10 52 32Z"/>'], robot: ['#5bb8f5', '<path d="M46 34V14h8v20Z"/><circle cx="50" cy="13" r="7"/>'],
  unicornio: ['#c9a6ff', '<path d="M43 34 50 4 57 34Z" fill="#ffcb2e"/><path d="M22 42 24 20 42 32ZM78 42 76 20 58 32Z"/>'], pollito: ['#ffd84a', '<path d="M50 32C40 26 42 14 50 10 58 14 60 26 50 32Z"/>']
};

export const AVATARS = Object.keys(PARTS);
const FACE = `<circle cx="50" cy="58" r="33"/></g><g fill="#2a1a4f"><circle cx="38" cy="55" r="5"/><circle cx="62" cy="55" r="5"/></g><g fill="#fff"><circle cx="36.500" cy="53" r="1.800"/><circle cx="60.500" cy="53" r="1.800"/></g><g fill="#ff4f5e" opacity=".5"><circle cx="29" cy="65" r="5"/><circle cx="71" cy="65" r="5"/></g><path d="M43 65q7 8 14 0" fill="none" stroke="#2a1a4f" stroke-width="3" stroke-linecap="round"/>`;

export function Avatar({ id }: { id: string }) {
  const [color, extra] = PARTS[id] ?? PARTS.gato;
  return <svg viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<g fill="${color}">${extra}${FACE}` }} />;
}
