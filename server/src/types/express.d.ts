import * as multer from 'multer';

declare global {
  namespace Express {
    interface User {
      id?: string;
      _id?: any;
      email?: string;
      role?: string;
      [key: string]: any;
    }

    interface Request {
      requestId?: string;
      user?: User;
      file?: multer.File;
      files?: multer.File[] | { [fieldname: string]: multer.File[] };
      token?: string;
      admin?: any;
    }
  }
}

export {};

