import { BORDER, CARD, ACCENT, TEXT, MUTED } from "../theme";
import Shell from "../components/layout/Shell";

const SECTIONS = [
  {
    n: "1", t: "Общие положения",
    items: [
      "Настоящие Правила регулируют использование автоматического сервиса обмена криптовалют.",
      "Сервис предоставляет услуги автоматического обмена криптовалют без посредников.",
      "Сервис оставляет за собой право изменять условия с уведомлением через сайт.",
      "Услуги доступны только совершеннолетним пользователям.",
    ],
  },
  {
    n: "2", t: "Условия обмена",
    items: [
      "Курс фиксируется в момент создания заявки на 30 минут.",
      "Пользователь обязан отправить средства в одной транзакции точной суммой в указанное время.",
      "При опоздании или отправке неверной суммы курс может быть пересчитан по актуальным данным.",
      "Минимальные и максимальные суммы указаны для каждой валютной пары.",
      "Сервис не несёт ответственности за задержки в сети блокчейн.",
    ],
  },
  {
    n: "3", t: "Ответственность пользователя",
    items: [
      "Пользователь несёт полную ответственность за правильность указанного адреса кошелька получателя.",
      "Сервис не несёт ответственности за потерю средств в результате ошибки в адресе.",
      "Пользователь подтверждает законность происхождения обмениваемых средств.",
      "Запрещено использование сервиса для отмывания денег или финансирования незаконной деятельности.",
    ],
  },
  {
    n: "4", t: "Конфиденциальность",
    items: [
      "Сервис собирает минимальный объём данных: email (опционально) и адреса кошельков.",
      "Данные не передаются третьим лицам без законных оснований.",
      "Все передаваемые данные шифруются по стандарту TLS 1.3.",
    ],
  },
];

export default function TermsPage({ siteName }) {
  return (
    <Shell title="Правила использования" sub="Юридическая информация">
      <div style={{ padding: "13px 17px", background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.15)", borderRadius: 9, marginBottom: 28, display: "flex", gap: 10, alignItems: "flex-start" }}>
        <span style={{ color: "#F59E0B", flexShrink: 0 }}>⚠</span>
        <span style={{ fontSize: 12, color: "rgba(245,158,11,0.75)", lineHeight: 1.65 }}>
          Использование {siteName} означает полное согласие со всеми условиями данного документа.
        </span>
      </div>

      {SECTIONS.map((s, i) => (
        <div key={i} style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 800, color: TEXT, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 6, background: "rgba(0,212,180,0.1)", border: "1px solid rgba(0,212,180,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: ACCENT, flexShrink: 0 }}>{s.n}</span>
            {s.t}
          </h2>
          <div style={{ paddingLeft: 30 }}>
            {s.items.map((item, j) => (
              <div key={j} style={{ display: "flex", gap: 8, marginBottom: 7 }}>
                <span style={{ color: "rgba(0,212,180,0.4)", flexShrink: 0, marginTop: 3, fontSize: 9 }}>◆</span>
                <span style={{ color: MUTED, fontSize: 13, lineHeight: 1.75 }}>{item}</span>
              </div>
            ))}
          </div>
          {i < SECTIONS.length - 1 && <div style={{ height: 1, background: BORDER, marginTop: 18 }}/>}
        </div>
      ))}
    </Shell>
  );
}
