import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBiddingFields1780158766923 implements MigrationInterface {
    name = 'AddBiddingFields1780158766923'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" ADD "current_price" numeric NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" ADD "min_bid_increment" numeric NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" ADD "current_winner_id" character varying`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" ADD "bid_count" integer NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" DROP COLUMN "bid_count"`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" DROP COLUMN "current_winner_id"`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" DROP COLUMN "min_bid_increment"`);
        await queryRunner.query(`ALTER TABLE "catalog"."auctions" DROP COLUMN "current_price"`);
    }

}
