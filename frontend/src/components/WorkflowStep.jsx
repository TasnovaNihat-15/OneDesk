export default function WorkflowStep({ number, title, description, last = false }) {
  return (
    <div className="relative flex gap-4 sm:gap-5">
      <div className="flex flex-col items-center">
        <span className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center text-base font-extrabold shadow-[0_10px_24px_rgba(45,104,196,0.22)]">
          {number}
        </span>
        {!last && <span className="w-px flex-1 min-h-[62px] bg-primary/20 mt-2" />}
      </div>

      <div className="pb-10">
        <h3 className="text-base sm:text-lg font-extrabold text-ink pt-2">{title}</h3>
        <p className="text-sm sm:text-base text-muted leading-7 mt-2 max-w-[470px]">
          {description}
        </p>
      </div>
    </div>
  )
}
