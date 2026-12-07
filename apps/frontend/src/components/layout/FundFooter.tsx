/* eslint-disable @next/next/no-img-element */

// Обязательный блок по договору с Фондом содействия инновациям (Приложение 3):
// логотипы Фонда и мероприятия «Платформа университетского технологического предпринимательства» и текст о поддержке.
// Официальные логотипы — public/fund/fasie.png и platform.png.
export const FUND_TEXT =
  "Проект реализован при поддержке Фонда содействия инновациям в рамках программы «Студенческий стартап» мероприятия «Платформа университетского технологического предпринимательства» федерального проекта «Технологии»"

export function FundFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`w-full flex flex-col items-center gap-3 px-5 py-6 text-center ${className}`}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <img src="/fund/fasie.png" alt="Фонд содействия инновациям" className="h-16 w-auto" />
        <img
          src="/fund/platform.png"
          alt="Платформа университетского технологического предпринимательства"
          className="h-[104px] w-auto -my-5"
        />
      </div>
      <p className="text-tertiary leading-snug" style={{ fontSize: 11.5, maxWidth: 420 }}>
        {FUND_TEXT}
      </p>
    </footer>
  )
}
