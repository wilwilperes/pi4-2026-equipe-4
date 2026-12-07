declare module 'multer' {
  export interface DiskStorageOptions {
    destination?: string | ((req: any, file: any, cb: (error: Error | null, destination: string) => void) => void);
    filename?: (req: any, file: any, cb: (error: Error | null, filename: string) => void) => void;
  }
  export function diskStorage(options: DiskStorageOptions): any;
  export function memoryStorage(): any;
  const multer: any;
  export default multer;
}
