import "vuetify/styles";
import "@mdi/font/css/materialdesignicons.css";
import { createVuetify } from "vuetify";

export const vuetify = createVuetify({
  theme: {
    defaultTheme: "calorieTheme",
    themes: {
      calorieTheme: {
        dark: false,
        colors: {
          background: "#f7f4ed",
          surface: "#fffdfa",
          primary: "#264653",
          secondary: "#2a9d8f",
          accent: "#e76f51",
          info: "#3a86ff",
          success: "#2a9d8f",
          warning: "#ffb703",
          error: "#d62828",
        },
      },
    },
  },
  defaults: {
    VTextField: {
      variant: "outlined",
      color: "primary",
      density: "comfortable",
    },
    VSelect: {
      variant: "outlined",
      color: "primary",
      density: "comfortable",
    },
    VTextarea: {
      variant: "outlined",
      color: "primary",
    },
    VCard: {
      rounded: "xl",
    },
    VBtn: {
      rounded: "lg",
    },
  },
});
