import { neon } from '@neondatabase/serverless';

// 서버 컴포넌트에서 사용할 DB 클라이언트
export const sql = neon(process.env.DATABASE_URL!);
