import { parseEmail } from "../contacts/email";
import type { DomainRepository } from "../domains/domain";
import type { EmailProvisioner } from "../mail/email-provisioner";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import type { Sender, SenderRepository } from "./sender";

interface Deps {
  senders: SenderRepository;
  domains: DomainRepository;
  provisioner: EmailProvisioner;
}

export function createSenderService({ senders, domains, provisioner }: Deps) {
  return {
    async addSender(workspaceId: string, input: { email: string; name: string }): Promise<Sender> {
      const email = parseEmail(input.email);
      const name = input.name.trim();
      if (!name) throw new ValidationError("Falta o nome do remetente.");

      const domainName = email.split("@")[1];
      const domain = await domains.findByName(domainName);
      if (!domain || domain.workspaceId !== workspaceId) {
        throw new ValidationError(`Cadastre e verifique ${domainName} antes de usar como remetente.`);
      }
      if (domain.status !== "verified") {
        throw new ValidationError(`${domainName} ainda não foi verificado.`);
      }
      if (await senders.findByEmail(email)) {
        throw new ConflictError(`O remetente ${email} já existe.`);
      }

      const { providerSenderId } = await provisioner.createSender(email);
      return senders.create({ workspaceId, domainId: domain.id, email, name, providerSenderId });
    },

    listSenders(workspaceId: string): Promise<Sender[]> {
      return senders.listByWorkspace(workspaceId);
    },

    async getSender(workspaceId: string, id: string): Promise<Sender> {
      const sender = await senders.findById(id);
      if (!sender || sender.workspaceId !== workspaceId) throw new NotFoundError("Remetente não encontrado.");
      return sender;
    },
  };
}

export type SenderService = ReturnType<typeof createSenderService>;
