type PromptCardProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export const PromptCard = ({ id, label, value, onChange, placeholder }: PromptCardProps) => (
  <div className="glass-card p-5 space-y-3">
    <label htmlFor={id} className="font-heading text-lg text-foreground text-shadow-soft block">
      {label}
    </label>
    <textarea
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={3}
      maxLength={2000}
      className="w-full bg-transparent text-foreground text-sm leading-relaxed placeholder:text-muted/60 resize-none focus:outline-none min-h-[80px] border-b border-white/20 pb-2 focus:border-white/40 transition-colors"
    />
  </div>
);
