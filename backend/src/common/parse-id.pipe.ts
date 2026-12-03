import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const MAX_INT4 = 2_147_483_647;

// Like ParseIntPipe, but also rejects values a Postgres INT column cannot hold (those would surface as 500s).
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d+$/.test(value) ? Number(value) : NaN;
    if (!Number.isInteger(id) || id < 1 || id > MAX_INT4) {
      throw new BadRequestException('id must be a positive integer');
    }
    return id;
  }
}
