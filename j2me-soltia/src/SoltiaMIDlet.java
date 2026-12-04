import javax.microedition.media.*;
import javax.microedition.midlet.*;
import javax.microedition.lcdui.*;
import javax.microedition.lcdui.game.*;
import javax.microedition.rms.*;

public class SoltiaMIDlet extends MIDlet implements Runnable, CommandListener {
    private SoltiaCanvas canvas;
    private volatile boolean running;
    private Command cmdExit;
    private Command cmdSave;

    public SoltiaMIDlet() {
        canvas = new SoltiaCanvas();
        cmdExit = new Command("Salir", Command.EXIT, 1);
        cmdSave = new Command("Guardar", Command.SCREEN, 2);
        canvas.addCommand(cmdExit);
        canvas.addCommand(cmdSave);
        canvas.setCommandListener(this);
    }

    protected void startApp() {
        Display.getDisplay(this).setCurrent(canvas);
        if (!running) {
            running = true;
            new Thread(this).start();
        }
    }

    protected void pauseApp() {
        running = false;
    }

    protected void destroyApp(boolean unconditional) {
        running = false;
    }

    public void commandAction(Command c, Displayable d) {
        if (c == cmdExit) {
            destroyApp(true);
            notifyDestroyed();
        } else if (c == cmdSave) {
            canvas.saveGame();
        }
    }

    public void run() {
        while (running) {
            long t0 = System.currentTimeMillis();
            canvas.tick();
            canvas.render();
            long dt = System.currentTimeMillis() - t0;
            if (dt < 50) {
                try { Thread.sleep(50 - dt); } catch (InterruptedException ie) {}
            }
        }
    }

    static class SoltiaCanvas extends GameCanvas {
        private int state = 0; // 0=SELECT, 1=PLAY, 2=OVER
        private int heroClass = 0;
        private int px = 110, py = 150;
        private int lv = 1, exp = 0, hp = 150, maxHp = 150, mp = 60, maxMp = 60;
        private int atk = 22, gold = 120, weaponLv = 0, guardian = 0, zone = 0, fury = 0;
        private int ex = 160, ey = 90, ehp = 80, emaxHp = 80;
        private int atkAnim = 0;
        private String msg = "Bienvenido a Soltia";

        private static final String[] CLASS_NAMES = {"Caballero", "Lancero", "Místico"};
        private static final String[] GUARD_NAMES = {"Ignis", "Undine", "Sylph", "Gnome"};
        private static final int[] GUARD_COLORS = {0xFF5722, 0x29B6F6, 0x66BB6A, 0xD4A359};
        private static final String[] ZONE_NAMES = {"Aldea Soltia", "Bosque Susurros", "Ruinas Antiguas", "Volcán Oscuro"};

        SoltiaCanvas() {
            super(false);
            loadGame();
        }

        void saveGame() {
            try {
                RecordStore rs = RecordStore.openRecordStore("soltia_save", true);
                String data = lv + "," + hp + "," + maxHp + "," + atk + "," + gold + "," + weaponLv + "," + guardian + "," + zone;
                byte[] b = data.getBytes();
                if (rs.getNumRecords() == 0) rs.addRecord(b, 0, b.length);
                else rs.setRecord(1, b, 0, b.length);
                rs.closeRecordStore();
                msg = "Partida guardada!";
            } catch (Exception e) {
                msg = "Error RMS";
            }
        }

        void loadGame() {
            try {
                RecordStore rs = RecordStore.openRecordStore("soltia_save", false);
                if (rs.getNumRecords() > 0) {
                    String s = new String(rs.getRecord(1));
                    int p1 = s.indexOf(',');
                    if (p1 > 0) {
                        lv = Integer.parseInt(s.substring(0, p1));
                        msg = "Save Nv." + lv + " listo";
                    }
                }
                rs.closeRecordStore();
            } catch (Exception e) {}
        }

        protected void keyPressed(int keyCode) {
            int act = getGameAction(keyCode);
            if (state == 0) {
                if (act == LEFT || keyCode == KEY_NUM4) heroClass = (heroClass + 2) % 3;
                else if (act == RIGHT || keyCode == KEY_NUM6) heroClass = (heroClass + 1) % 3;
                else if (act == FIRE || keyCode == KEY_NUM5) {
                    maxHp = heroClass == 0 ? 160 : (heroClass == 1 ? 135 : 120);
                    hp = maxHp;
                    atk = heroClass == 1 ? 26 : 22;
                    state = 1;
                    msg = CLASS_NAMES[heroClass] + " listo!";
                }
            } else if (state == 1) {
                if (act == FIRE || keyCode == KEY_NUM5) doAttack(1, 0);
                else if (keyCode == KEY_NUM1) doAttack(2, 15);
                else if (keyCode == KEY_NUM3) {
                    guardian = (guardian + 1) % 4;
                    msg = "Guardián: " + GUARD_NAMES[guardian];
                } else if (keyCode == KEY_NUM7) {
                    if (gold >= 30) { gold -= 30; hp = Math.min(maxHp, hp + 70); msg = "+70 HP (-30G)"; }
                } else if (keyCode == KEY_NUM9) {
                    int cost = (weaponLv + 1) * 50;
                    if (gold >= cost) { gold -= cost; weaponLv++; msg = "Arma +" + weaponLv; }
                } else if (keyCode == KEY_NUM0 && fury >= 100) {
                    fury = 0;
                    doAttack(4, 0);
                    msg = "FURIA " + GUARD_NAMES[guardian] + "!";
                }
            } else if (state == 2) {
                if (act == FIRE || keyCode == KEY_NUM5) {
                    hp = maxHp;
                    state = 0;
                }
            }
        }

        private void doAttack(int mult, int mpCost) {
            if (mp < mpCost) { msg = "Sin MP"; return; }
            mp -= mpCost;
            atkAnim = 6;
            try { Manager.playTone(72, 60, 80); } catch (Exception e) {}
            if (zone == 0) return;
            int dx = Math.abs(px - ex);
            int dy = Math.abs(py - ey);
            if (dx < 36 && dy < 36) {
                int dmg = (atk + weaponLv * 6 + guardian * 3) * mult;
                ehp -= dmg;
                fury = Math.min(100, fury + 20);
                msg = "Golpe -" + dmg;
                if (ehp <= 0) {
                    gold += 35;
                    exp += 30;
                    if (exp >= lv * 50) {
                        exp = 0; lv++; maxHp += 20; hp = maxHp; atk += 4;
                        msg = "SUBISTE A NV." + lv + "!";
                    }
                    emaxHp = 70 + zone * 40;
                    ehp = emaxHp;
                    ex = 40 + ((px + 90) % 150);
                    ey = 70 + ((py + 70) % 160);
                }
            }
        }

        void tick() {
            if (state != 1) return;
            int ks = getKeyStates();
            int w = getWidth();
            int h = getHeight();
            if ((ks & UP_PRESSED) != 0) py -= 4;
            if ((ks & DOWN_PRESSED) != 0) py += 4;
            if ((ks & LEFT_PRESSED) != 0) px -= 4;
            if ((ks & RIGHT_PRESSED) != 0) px += 4;

            if (px > w - 18) { zone = (zone + 1) % 4; px = 22; emaxHp = 70 + zone * 40; ehp = emaxHp; }
            if (px < 6) { zone = (zone + 3) % 4; px = w - 26; emaxHp = 70 + zone * 40; ehp = emaxHp; }
            if (py < 44) py = 44;
            if (py > h - 28) py = h - 28;
            if (atkAnim > 0) atkAnim--;
            if (mp < maxMp) mp++;

            if (zone > 0) {
                if (ex < px) ex += 2; else if (ex > px) ex -= 2;
                if (ey < py) ey += 2; else if (ey > py) ey -= 2;
                if (Math.abs(px - ex) < 16 && Math.abs(py - ey) < 16) {
                    hp -= (4 + zone * 3);
                    if (hp <= 0) { hp = 0; state = 2; }
                }
            }
        }

        void render() {
            Graphics g = getGraphics();
            int w = getWidth();
            int h = getHeight();
            g.setColor(0x141926);
            g.fillRect(0, 0, w, h);

            if (state == 0) {
                g.setColor(0xFFD54F);
                g.drawString("WIND OF SOLTIA J2ME", w / 2, 24, Graphics.TOP | Graphics.HCENTER);
                g.setColor(0xFFFFFF);
                g.drawString("< " + CLASS_NAMES[heroClass] + " >", w / 2, 85, Graphics.TOP | Graphics.HCENTER);
                g.setColor(0x90CAF9);
                g.drawString("Pulsa 5 / FIRE para jugar", w / 2, 130, Graphics.TOP | Graphics.HCENTER);
                g.drawString("1:Hab 3:Guard 7:Poc 9:Forja", w / 2, 165, Graphics.TOP | Graphics.HCENTER);
                flushGraphics();
                return;
            }

            g.setColor(zone == 0 ? 0x264628 : (zone == 1 ? 0x1A3620 : (zone == 2 ? 0x3A342E : 0x3D1C18)));
            g.fillRect(0, 40, w, h - 60);

            // Héroe
            g.setColor(0x4DA6FF);
            g.fillRect(px, py, 16, 16);
            g.setColor(GUARD_COLORS[guardian]);
            g.fillArc(px + 14, py - 4, 7, 7, 0, 360);
            if (atkAnim > 0) {
                g.drawArc(px - 10, py - 10, 36, 36, 0, 360);
            }

            // Enemigo
            if (zone > 0) {
                g.setColor(0xE53935);
                g.fillRect(ex, ey, 18, 18);
                g.setColor(0x66BB6A);
                g.fillRect(ex, ey - 5, (18 * Math.max(0, ehp)) / emaxHp, 3);
            }

            // HUD
            g.setColor(0x0D111A);
            g.fillRect(0, 0, w, 40);
            g.setColor(0xFFD54F);
            g.drawString("Nv" + lv + " +" + weaponLv + " " + ZONE_NAMES[zone], 4, 2, Graphics.TOP | Graphics.LEFT);
            g.setColor(0xEF5350);
            g.drawString("HP:" + hp + "/" + maxHp + " G:" + gold, 4, 20, Graphics.TOP | Graphics.LEFT);

            g.setColor(0x0D111A);
            g.fillRect(0, h - 20, w, 20);
            g.setColor(0xECEFF1);
            g.drawString(msg, 4, h - 18, Graphics.TOP | Graphics.LEFT);

            if (state == 2) {
                g.setColor(0xEF5350);
                g.drawString("GAME OVER - Pulsa 5", w / 2, h / 2, Graphics.TOP | Graphics.HCENTER);
            }
            flushGraphics();
        }
    }
}
