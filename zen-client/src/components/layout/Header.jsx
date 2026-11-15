import { format } from 'date-fns'

function Header() {
  return (
    <header className="flex h-[76px] items-center justify-between border-b border-[#eeeaf5] bg-white px-5 md:px-8">
      <div>
        <p className="text-sm font-semibold text-[#39245b]">
          Your study space
        </p>
        <p className="text-xs text-gray-400">
          {format(new Date(), 'EEEE, dd MMMM yyyy')}
        </p>
      </div>
    </header>
  )
}

export default Header