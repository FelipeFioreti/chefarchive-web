# Pendências

## Resolvido: `setTimeout` dentro do `effect` do sidebar

A ideia era trocar o `setTimeout` por `afterNextRender` no `effect` que levava o foco para o menu. Não é mais necessário: o `constructor` e os `effect` do `sidebar-component.ts` foram removidos para simplificar o código.

## Opcional: acessibilidade do menu no celular

Ao abrir o menu pelo ☰, o foco do teclado continua no botão, em vez de ir para dentro do menu. Para quem usa toque, não muda nada. Só afeta quem navega por teclado ou leitor de tela em telas pequenas.
