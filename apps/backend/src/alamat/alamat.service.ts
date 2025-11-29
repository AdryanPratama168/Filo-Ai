import { Injectable } from '@nestjs/common';
import { CreateAlamatDto } from './dto/create-alamat.dto';
import { UpdateAlamatDto } from './dto/update-alamat.dto';

@Injectable()
export class AlamatService {
  create(createAlamatDto: CreateAlamatDto) {
    return 'This action adds a new alamat';
  }

  findAll() {
    return `This action returns all alamat`;
  }

  findOne(id: number) {
    return `This action returns a #${id} alamat`;
  }

  update(id: number, updateAlamatDto: UpdateAlamatDto) {
    return `This action updates a #${id} alamat`;
  }

  remove(id: number) {
    return `This action removes a #${id} alamat`;
  }
}
