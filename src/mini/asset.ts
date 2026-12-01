export const asset = (p: string) => new URL(import.meta.env.BASE_URL + p, window.location.href).href;
