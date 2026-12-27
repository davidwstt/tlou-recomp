<div align="center">

<img src="icon.jpg" alt="TLOU Recomp" width="160">

# TLOU Recomp

### The Last of Us Remastered — on the Nintendo Switch

*A static recompilation of the PS4 version, built from **your own** copy of the game.*

[![Status](https://img.shields.io/badge/status-test%20version-f0a500?style=for-the-badge)](#-status)
[![Platform](https://img.shields.io/badge/Nintendo%20Switch-homebrew-e60012?style=for-the-badge&logo=nintendoswitch&logoColor=white)](#-install)
[![License](https://img.shields.io/badge/license-GPL--3.0-2b6cb0?style=for-the-badge)](LICENSE)

<a href="https://davidwstt.github.io/tlou-recomp/"><img src="https://img.shields.io/badge/%E2%96%B6%20%20OPEN%20THE%20INSTALLER-111111?style=for-the-badge&labelColor=c25a17" alt="Open the installer" height="44"></a>
&nbsp;
<a href="https://www.youtube.com/@Davidwstt"><img src="https://img.shields.io/badge/YouTube-@Davidwstt-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube @Davidwstt" height="44"></a>

**🇬🇧 English** · [🇧🇷 Português](#-português)

[Status](#-status) · [Install](#-install) · [Troubleshooting](#-troubleshooting) · [Roadmap](#-roadmap) · [Credits](#-credits)

</div>

---

> [!IMPORTANT]
> **You need your own legal copy of the game** (PS4, `CUSA00557`, update 1.09). No game file is hosted here: the installer prepares the SD card **in your browser**, from your files, and nothing is uploaded anywhere.

## 🚧 Status

**Public test version.** It reaches gameplay on the Switch at about 16 to 20 FPS before frame generation, and it still has bugs. What changed in each version is on the [installer page](https://davidwstt.github.io/tlou-recomp/#updates); news on **[YouTube](https://www.youtube.com/@Davidwstt)**.

## 🎮 Install

**What you need:** a Switch with Atmosphère and Sphaira, an SD card in **exFAT** with about 60 GB free, and the game and update 1.09 as `.pkg` files.

1. Open the **[installer](https://davidwstt.github.io/tlou-recomp/)** in Chrome or Edge on a PC.
2. **Choose your game:** select the game and the update `.pkg` together. The page opens them by itself. (Already extracted to a folder? Use *Advanced*.)
3. *(Optional)* **Smoother picture:** pick `Lossless.dll` from your own copy of [Lossless Scaling](https://store.steampowered.com/app/993090/Lossless_Scaling/) (Steam, `lsfg-vk` beta): the game makes the frames it can, and only the missing ones are generated, up to 30.
4. **Choose the SD card** and click **Prepare the card**. The files go straight to the card, with no zip. If it stops halfway, start again: what is already copied is kept.
5. In Sphaira, install a forwarder of `switch/tlou/tlou_switch.nro`: **39‑bit** address space, 4 cores. Always start the game from it.

In the game, **+ and − together** open the options menu.

## 🩺 Troubleshooting

<details>
<summary><b>“Missing files”</b></summary>

Choose the game and the update together, both `.pkg` files.
</details>

<details>
<summary><b>“This eboot.bin is not from update 1.09”</b></summary>

Only `CUSA00557` with update `1.09` works for now.
</details>

<details>
<summary><b>Any other error</b></summary>

On the installer page click **📋 Copy log to report** and paste it into an [Issue](../../issues/new/choose).
</details>

## 🗺️ Roadmap

- [x] Boots and reaches gameplay
- [x] Web installer
- [ ] Playable speed
- [x] First public test version

## 🤝 Credits

A project by **[Davidwstt](https://www.youtube.com/@Davidwstt)**, made with lots of AI and faith. 🤖🙏

Built on the work of many people: **shadPS4**, **SpartanPort**, **deko3d**, **lsfg‑deko3d**, **blacklight_reswitch** and **celosia‑nx** (PalindromicBreadLoaf, lemasterxar5: frame generation), and **renut_nx_ultimate_installer** (the page's look). See [NOTICES.md](NOTICES.md).

## ⚖️ License & legal

Licensed under **GPL‑3.0** — see [LICENSE](LICENSE).

*The Last of Us* and related marks belong to **Sony Interactive Entertainment**. This is a non‑profit, fan‑made project, **not affiliated with or endorsed by Sony or Naughty Dog**. **If any rights holder asks, the project is taken down immediately.** See the [full notice](docs/AVISO.md).

---

<div align="center">

## 🇧🇷 Português

</div>

> [!IMPORTANT]
> **Você precisa ter a sua própria cópia legal do jogo** (PS4, `CUSA00557`, atualização 1.09). Nenhum arquivo do jogo fica aqui: o instalador prepara o cartão SD **no seu navegador**, a partir dos seus arquivos, e nada é enviado para lugar nenhum.

### 🚧 Situação

**Versão pública de teste.** Já chega na gameplay no Switch, a uns 16 a 20 FPS antes do gerador de quadros, e ainda tem erros. O que mudou em cada versão está na [página do instalador](https://davidwstt.github.io/tlou-recomp/#updates); as novidades saem no **[YouTube](https://www.youtube.com/@Davidwstt)**.

### 🎮 Instalar

**O que precisa:** um Switch com Atmosphère e Sphaira, um cartão SD em **exFAT** com uns 60 GB livres e o jogo e a atualização 1.09 em `.pkg`.

1. Abra o **[instalador](https://davidwstt.github.io/tlou-recomp/)** no Chrome ou no Edge, num PC.
2. **Escolha o jogo:** selecione juntos o `.pkg` do jogo e o da atualização. A página abre os dois sozinha. (Já extraiu para uma pasta? Use o *Avançado*.)
3. *(Opcional)* **Imagem mais lisa:** escolha o `Lossless.dll` da sua própria cópia do [Lossless Scaling](https://store.steampowered.com/app/993090/Lossless_Scaling/) (Steam, beta `lsfg-vk`): o jogo faz os quadros que consegue, e só os que faltam são gerados, até 30.
4. **Escolha o cartão SD** e clique em **Preparar o cartão**. Os arquivos vão direto para o cartão, sem zip. Se parar no meio, comece de novo: o que já foi copiado é aproveitado.
5. No Sphaira, instale um forwarder de `switch/tlou/tlou_switch.nro`: endereço de **39‑bit** e 4 núcleos. Abra o jogo sempre por ele.

No jogo, **+ e − juntos** abrem o menu de opções.

### 🩺 Deu erro?

Na página do instalador, clique em **📋 Copiar log para relatar** e cole numa [Issue](../../issues/new/choose).

### 🗺️ Próximos passos

- [x] Abre e chega na gameplay
- [x] Instalador web
- [ ] Velocidade jogável
- [x] Primeira versão pública de teste

### 🤝 Créditos e aviso legal

Um projeto de **[Davidwstt](https://www.youtube.com/@Davidwstt)**, feito com muita IA e fé. 🤖🙏 Veja a [lista completa](#-credits) e o [aviso](docs/AVISO.md).
