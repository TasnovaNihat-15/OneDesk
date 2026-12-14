export default function FeatureCard({ icon: Icon, title, description }) {
  return (
    <article className="group rounded-[22px] border border-[#E2EAF5] bg-white p-6 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(45,104,196,0.10)] transition-all duration-300">
      <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mb-5 group-hover:bg-primary group-hover:text-white transition-colors">
        <Icon size={23} strokeWidth={2} />
      </div>
      <h3 className="text-lg font-extrabold text-ink">{title}</h3>
      <p className="mt-2.5 text-sm leading-6 text-muted">{description}</p>
    </article>
  )
}
