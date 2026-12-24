import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropDuplicateBrandIdColumn1798119056390 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "cars"
      SET "brand_id" = COALESCE("brand_id", "brandId")
      WHERE "brandId" IS NOT NULL
    `);
    await queryRunner.query(`ALTER TABLE "cars" DROP COLUMN IF EXISTS "brandId"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "cars" ADD COLUMN IF NOT EXISTS "brandId" integer`);
  }
}