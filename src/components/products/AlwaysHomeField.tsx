interface AlwaysHomeFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const AlwaysHomeField = ({ checked, onChange }: AlwaysHomeFieldProps) => (
  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[13px] bg-muted px-3.5 py-2">
    <input type="checkbox" className="round-check" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <span className="min-w-0 leading-tight">
      <span className="block font-semibold">Toujours à la maison</span>
      <span className="block text-[13px] text-muted-foreground">Décoché d'office en ajoutant une recette aux courses</span>
    </span>
  </label>
);

export default AlwaysHomeField;
