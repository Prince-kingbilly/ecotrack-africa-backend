declare module 'express-serve-static-core' {
    interface Request {
        file: Express.Multer.File | undefined;
    }
}
export declare const upload: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
//# sourceMappingURL=upload.d.ts.map