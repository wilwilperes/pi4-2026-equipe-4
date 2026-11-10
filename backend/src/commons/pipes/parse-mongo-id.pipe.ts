import {
  BadRequestException,
  Injectable,
  Optional,
  PipeTransform,
} from '@nestjs/common';

const MONGO_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

@Injectable()
export class ParseMongoIdPipe implements PipeTransform<string, string> {
  private readonly fieldName: string;

  constructor(@Optional() fieldName?: string) {
    this.fieldName = fieldName ?? 'id';
  }

  transform(value: string): string {
    if (typeof value !== 'string' || !MONGO_ID_PATTERN.test(value)) {
      throw new BadRequestException({
        codigo: 'ID_INVALIDO',
        mensagem: `${this.fieldName} deve ser um ObjectId válido.`,
      });
    }
    return value;
  }
}
