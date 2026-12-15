export class TemplateEngine {
  render(template: string, params: Record<string, string>): string {
    return template.replace(/\{([A-Za-z0-9_-]+)\}/g, (_, key: string) => params[key] ?? '');
  }
}
