# Profilo della shell Linux (BusyBox ash) di LightTerm.
# Viene letto all'avvio di ogni scheda "Linux (BusyBox)".

# \e]0;...\a imposta il titolo della scheda (utente@pc: cartella) invece del percorso dell'exe
export PS1='\[\e]0;\u@\h: \w\a\]\[\e[1;32m\]\u@\h\[\e[0m\]:\[\e[1;34m\]\w\[\e[0m\]\$ '
export EDITOR=vi
export PAGER=less

alias ls='ls --color=auto'
alias ll='ls -lah --color=auto'
alias la='ls -A --color=auto'
alias grep='grep --color=auto'
alias ..='cd ..'
alias cls='clear'

# ssh scritto a mano: stesso keepalive delle sessioni di m (evita che le connessioni inattive cadano)
ssh() { command ssh -o ServerAliveInterval=30 -o ServerAliveCountMax=3 "$@"; }

# ---- sessioni SSH/Telnet: comando "m" + un alias per ogni sessione ----
m() {
  _lt_old=$(grep -o '^[^|#][^|]*' "$LT_DATA/sessions.conf" 2>/dev/null)
  "${LT_BUSYBOX:-busybox}" sh "$LT_BIN/m.sh" "$@"
  # ricarica gli alias: una sessione può essere stata creata o eliminata
  for _n in $_lt_old; do unalias "$_n" 2>/dev/null; done
  for _n in $(grep -o '^[^|#][^|]*' "$LT_DATA/sessions.conf" 2>/dev/null); do alias "$_n=m $_n"; done
  unset _n _lt_old
}
[ -f "$LT_DATA/sessions-aliases.sh" ] && . "$LT_DATA/sessions-aliases.sh"

# Il file personale ~/.lighttermrc (se esiste) viene caricato per ultimo
[ -f "$HOME/.lighttermrc" ] && . "$HOME/.lighttermrc"
