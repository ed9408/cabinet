// Archivos importados como texto (`with { type: "text" }`).
declare module "*.bash" {
  const content: string;
  export default content;
}
declare module "*.zsh" {
  const content: string;
  export default content;
}
declare module "*.fish" {
  const content: string;
  export default content;
}
declare module "*.ps1" {
  const content: string;
  export default content;
}
