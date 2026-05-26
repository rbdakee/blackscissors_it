// Верхняя utility-полоса. WP-B наполнит (статус «открыто», телефон, адрес, переключатель IT/EN).
export function TopBar() {
  return (
    <div className="utility">
      <div className="wrap">
        <div>
          <span className="util-dot" />
          Aperto oggi
        </div>
        <div className="util-right">Castellanza (VA)</div>
      </div>
    </div>
  );
}
