const initials = (name: string): string => {
  const words: string[] = name.trim().split(/[\s-]+/);
  return words.length > 1 ? `${words[0].charAt(0)}${words[1].charAt(0)}` : words[0].slice(0, 2) || '?';
};

const Avatar = ({ name }: { name: string }) => (
  <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-primary text-[12.5px] font-semibold uppercase text-primary-foreground">
    {initials(name)}
  </span>
);

export default Avatar;
