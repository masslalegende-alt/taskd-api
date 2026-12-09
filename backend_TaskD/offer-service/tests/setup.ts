process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgres://taskd:taskd@localhost:5432/taskd';
process.env.AUTH_SERVICE_URL ??= 'http://localhost:3001/api/v1';
process.env.INTERNAL_SERVICE_TOKEN ??= 'test-internal-token';
process.env.FILE_SIGNING_SECRET ??= 'test-file-signing-secret-0123456789';
process.env.FILE_STORAGE_DIR ??= 'C:\\Users\\ADMIN\\AppData\\Local\\Temp\\opencode\\taskd-uploads-test';
process.env.PUBLIC_API_ORIGIN ??= 'http://localhost:8080';
