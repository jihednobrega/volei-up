/**
 * PostCSS — o que faz o Tailwind funcionar.
 *
 * ⚠️ Sem este arquivo, o `@import 'tailwindcss'` do `globals.css` traz apenas o
 * reset e as variáveis do `@theme`. **Nenhuma classe utilitária é gerada**, e a
 * aplicação renderiza como HTML sem estilo.
 *
 * O sintoma engana: o CSS existe, tem 34 kB e carrega sem erro. O que falta são
 * as regras — `bg-accent`, `rounded-lg`, `min-h-touch` simplesmente não estão
 * lá.
 *
 * Nada mais pega isso: o `next build` compila, a verificação de tipos não
 * enxerga CSS, e os testes de componente conferem classes no atributo, não a
 * folha de estilo aplicada. Só aparece **abrindo a tela**.
 */

const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
