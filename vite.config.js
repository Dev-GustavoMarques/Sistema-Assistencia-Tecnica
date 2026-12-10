import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" faz os caminhos dos arquivos serem relativos.
// Assim o site funciona em qualquer endereço do GitHub Pages
// (ex.: https://usuario.github.io/nome-do-repositorio/) sem precisar configurar nada.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: {
    environment: "node", // os testes só cobrem regras puras (sem tela)
    include: ["src/**/*.test.js"],
  },
});
