import { PAGE } from "../constants";
import { CARD, BORDER, ACCENT, MUTED } from "../theme";
import Shell from "../components/layout/Shell";
import FaqItem from "../components/ui/FaqItem";

const DEFAULT_FAQ = [
  { id: 1, question: "Как быстро происходит обмен?",          answer: "Большинство обменов завершается за 5–30 минут. В 95% случаев — до 15 минут." },
  { id: 2, question: "Нужна ли регистрация?",                 answer: "Нет. Только адрес кошелька. Email для уведомлений — необязательно." },
  { id: 3, question: "Какой минимальный размер обмена?",      answer: "Минимальные суммы указаны для каждой пары. Обычно эквивалент 10–20 USD." },
  { id: 4, question: "Что делать, если обмен задержался?",    answer: "Если прошло более 1 часа — напишите в поддержку с ID заявки (CS-XXXXXXXX)." },
  { id: 5, question: "Безопасно ли использовать сервис?",     answer: "Да. AES-256 шифрование, non-custodial модель. 5 лет без инцидентов." },
  { id: 6, question: "Сколько подтверждений нужно?",           answer: "Зависит от валюты: BTC — 2, ETH — 12, большинство других — 1–6 подтверждений." },
];

export default function FAQPage({ faqList, goTo }) {
  const items = faqList.length ? faqList : DEFAULT_FAQ;

  return (
    <Shell title="Частые вопросы" sub="FAQ">
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "0 24px" }}>
        {items.map((item, i) => <FaqItem key={item.id || i} question={item.question} answer={item.answer} />)}
      </div>
      <div style={{ marginTop: 16, padding: "14px 18px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 11, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, color: MUTED }}>Не нашли ответ?</span>
        <button
          onClick={() => goTo(PAGE.SUPPORT)}
          style={{ background: "none", border: "none", color: ACCENT, fontSize: 12, cursor: "pointer", fontFamily: "var(--cs-font)" }}
        >
          Написать в поддержку →
        </button>
      </div>
    </Shell>
  );
}
