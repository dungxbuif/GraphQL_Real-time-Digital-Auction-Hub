import { Injectable } from '@nestjs/common';

export interface CursorParams {
  createdAt: Date;
  id: string;
}

@Injectable()
export class CursorService {
  encode(params: CursorParams): string {
    const json = JSON.stringify({
      createdAt: params.createdAt.toISOString(),
      id: params.id,
    });
    return Buffer.from(json).toString('base64');
  }

  decode(cursor: string): CursorParams | null {
    try {
      const json = Buffer.from(cursor, 'base64').toString('utf-8');
      const data = JSON.parse(json);
      return {
        createdAt: new Date(data.createdAt),
        id: data.id,
      };
    } catch {
      return null;
    }
  }
}
