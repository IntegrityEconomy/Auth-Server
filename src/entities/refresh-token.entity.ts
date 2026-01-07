import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity.js";

@Entity('refresh_tokens')
@Index('IDX_UNIQUE_SESSION_USER', ['sessionId', 'userId'], { unique: true })
export class RefreshToken{
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({name: 'user_id'})
    userId: string;

    @ManyToOne(() => User)
    @JoinColumn({name:'user_id'})
    user: User;

    @Column({name:'session_id'})
    sessionId: string;

    @Column({name:'hashed_token'})
    hashedToken: string;

    @CreateDateColumn({name:'created_at'})
    createdAt:Date;

    @Column({name:'expries_at', type:'timestamp'})
    expriesAt:Date;

    @Column({name:'is_revoked', default:false})
    isRevoked:boolean;

    @Column({name:'device_info',nullable:true})
    deviceInfo:string;

    @Column({name:'last_used_at', type:'timestamp', nullable:true})
    lastUsedAt:Date;
}