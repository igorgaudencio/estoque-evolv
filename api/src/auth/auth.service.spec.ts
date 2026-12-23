import { AuthService } from './auth.service';
import * as argon2 from 'argon2';
import { hashToken } from '../common/security';
describe('authentication',()=>{
  let auth:AuthService,db:any,users:any;
  beforeEach(async()=>{
    db={session:{deleteMany:jest.fn().mockResolvedValue({count:0}),create:jest.fn().mockResolvedValue({})},$transaction:jest.fn().mockResolvedValue([])};
    users={findByEmail:jest.fn().mockResolvedValue({id:'admin',email:'admin@example.test',passwordHash:await argon2.hash('test-password-123',{type:argon2.argon2id})})};
    auth=new AuthService(db,users);await auth.onModuleInit();
  });
  it('stores only a token hash and sets expiry',async()=>{
    const result=await auth.login('admin@example.test','test-password-123');
    expect(result.token).toHaveLength(64);
    expect(db.session.create.mock.calls[0][0].data.tokenHash).toBe(hashToken(result.token));
    expect(db.session.create.mock.calls[0][0].data.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
  it('rejects invalid password and nonexistent user with the same message',async()=>{
    await expect(auth.login('admin@example.test','wrong')).rejects.toThrow('Credenciais inválidas');
    users.findByEmail.mockResolvedValue(null);
    await expect(auth.login('unknown@example.test','wrong')).rejects.toThrow('Credenciais inválidas');
    expect(db.session.create).not.toHaveBeenCalled();
  });
  it('revokes a session on logout',async()=>{
    await auth.logout('opaque-token');
    expect(db.session.deleteMany).toHaveBeenCalledWith({where:{tokenHash:hashToken('opaque-token')}});
  });
});
