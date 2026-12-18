declare module 'virtual:python-helpers' {
  const files: Record<string, string>;
  export default files;
}

declare module 'electron' {
  export const shell: {
    openExternal(url: string): Promise<void>;
    openPath(filePath: string): Promise<string>;
  };
  export const webUtils:
    | {
        getPathForFile(file: File): string;
      }
    | undefined;
}

