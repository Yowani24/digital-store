export function StoreFooter() {
  return (
    <footer className="bg-[#201c4d] text-indigo-100">
      <div className="lg:hidden">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 text-sm sm:grid-cols-3 sm:px-7">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-sm">
                DS
              </span>
              <span>DigitalStore</span>
            </div>
            <p className="mt-3 max-w-sm leading-6 text-indigo-200">
              A plataforma definitiva para produtos digitais. Compra segura,
              entrega imediata.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-white">Ajuda</h2>
            <ul className="mt-2 space-y-1.5 leading-6 text-indigo-200">
              <li>Central de Suporte</li>
              <li>Perguntas Frequentes</li>
              <li>Política de Reembolso</li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-white">Legal</h2>
            <ul className="mt-2 space-y-1.5 leading-6 text-indigo-200">
              <li>Termos de Uso</li>
              <li>Privacidade</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-indigo-300 sm:px-7">
            <span>© 2024 DigitalStore. Todos os direitos reservados.</span>
            <PaymentMethods />
          </div>
        </div>
      </div>

      <div className="hidden border-t border-white/10 lg:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-indigo-300 sm:px-7">
          <span>© 2024 DigitalStore. Todos os direitos reservados.</span>
          <PaymentMethods />
        </div>
      </div>
    </footer>
  );
}

function PaymentMethods() {
  return (
    <div className="flex items-center gap-1.5 font-bold">
      {["VISA", "MASTER", "PIX"].map((paymentMethod) => (
        <span
          key={paymentMethod}
          className="rounded-sm bg-indigo-500/30 px-1.5 py-0.5"
        >
          {paymentMethod}
        </span>
      ))}
    </div>
  );
}
