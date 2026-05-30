import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1780155576802 implements MigrationInterface {
    name = 'InitialMigration1780155576802'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "catalog"."auctions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" text NOT NULL DEFAULT 'OPEN', "seller_id" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_87d2b34d4829f0519a5c5570368" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "catalog"."auction_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "auction_id" uuid NOT NULL, "title" character varying NOT NULL, "description" text NOT NULL, "starting_price" numeric NOT NULL, CONSTRAINT "REL_5585c765f276fe0b8792bd780d" UNIQUE ("auction_id"), CONSTRAINT "PK_4e79f95b4667ef97de745e04fbd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "catalog"."auction_items" ADD CONSTRAINT "FK_5585c765f276fe0b8792bd780d6" FOREIGN KEY ("auction_id") REFERENCES "catalog"."auctions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "catalog"."auction_items" DROP CONSTRAINT "FK_5585c765f276fe0b8792bd780d6"`);
        await queryRunner.query(`DROP TABLE "catalog"."auction_items"`);
        await queryRunner.query(`DROP TABLE "catalog"."auctions"`);
    }

}
