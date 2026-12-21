import { Module, forwardRef } from '@nestjs/common';
import { AthletesModule } from '../athletes/athletes.module';
import {
  IMemberRepository,
  MEMBER_REPO,
} from '../auth/application/ports/member.repository.port';
import {
  IUserUseCases,
  USER_USE_CASES,
} from '../auth/application/ports/user-use-cases.port';
import { AuthModule } from '../auth/auth.module';
import { InvitationRecipientService } from './application/invitation-recipient.service';
import { InvitationUseCases } from './application/invitation.use-cases';
import {
  IInvitationAuthProvider,
  INVITATION_AUTH_PROVIDER,
} from './application/ports/invitation-auth-provider.port';
import {
  IInvitationRecipientService,
  INVITATION_RECIPIENT_SERVICE,
} from './application/ports/invitation-recipient.port';
import { INVITATION_USE_CASES } from './application/ports/invitation-use-cases.port';
import {
  IInvitationAthleteCreation,
  INVITATION_ATHLETE_CREATION,
} from './application/ports/out/invitation-athlete-creation.port';
import { AthleteInvitationCreationAdapter } from './infrastructure/athlete-invitation-creation.adapter';
import { BetterAuthInvitationProviderAdapter } from './infrastructure/better-auth-invitation-provider.adapter';

@Module({
  imports: [forwardRef(() => AuthModule), forwardRef(() => AthletesModule)],
  providers: [
    BetterAuthInvitationProviderAdapter,
    AthleteInvitationCreationAdapter,
    {
      provide: INVITATION_AUTH_PROVIDER,
      useClass: BetterAuthInvitationProviderAdapter,
    },
    {
      provide: INVITATION_ATHLETE_CREATION,
      useClass: AthleteInvitationCreationAdapter,
    },
    {
      provide: INVITATION_RECIPIENT_SERVICE,
      useFactory: (
        memberRepo: IMemberRepository,
        userUseCases: IUserUseCases,
        invitationAthleteCreation: IInvitationAthleteCreation
      ) =>
        new InvitationRecipientService(
          memberRepo,
          userUseCases,
          invitationAthleteCreation
        ),
      inject: [MEMBER_REPO, USER_USE_CASES, INVITATION_ATHLETE_CREATION],
    },
    {
      provide: INVITATION_USE_CASES,
      useFactory: (
        recipientService: IInvitationRecipientService,
        invitationAuthProvider: IInvitationAuthProvider
      ) => new InvitationUseCases(recipientService, invitationAuthProvider),
      inject: [INVITATION_RECIPIENT_SERVICE, INVITATION_AUTH_PROVIDER],
    },
  ],
  exports: [INVITATION_USE_CASES, INVITATION_RECIPIENT_SERVICE],
})
export class InvitationsModule {}
