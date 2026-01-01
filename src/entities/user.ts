import {Entity,Column,PrimaryGeneratedColumn, CreateDateColumn} from 'typeorm'

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: number;

  @Column({unique: true})
  email: string;

  @Column({name: 'password_hash'})
  password: string;

  @Column({name: 'email_verified', default: false})
  emailVerified: boolean;

  @CreateDateColumn({name: 'created_at'})
  createdAt: Date;
}