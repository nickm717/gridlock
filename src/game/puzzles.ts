import type { Difficulty, Puzzle } from "./types";

/**
 * Curated puzzle library (prototype).
 *
 * Generated with `npm run generate-puzzles`, hand-picked, and verified:
 * `optimalMoves` must equal the solver's result, which the test suite and
 * `npm run validate-puzzles` enforce. Daily and practice sets are disjoint so
 * practice never spoils an upcoming daily.
 *
 * Difficulty is assigned by optimal move count for now; it still needs
 * calibration against real play data (handoff §4).
 */

const p = (id: string, layout: string, optimalMoves: number, difficulty: Difficulty): Puzzle => ({
  id,
  layout,
  optimalMoves,
  difficulty,
});

export const DAILY_POOL: Puzzle[] = [
  p("d-e1", "AABCC.DDBE.F.XXE.F.GGGHHIJJ...I.....", 4, "easy"),
  p("d-e2", "..AAB....CB.XX.C.DE..FGDE..FGDE.....", 4, "easy"),
  p("d-e3", ".AAA....B...XXB.CD..E.CD..E.....E...", 5, "easy"),
  p("d-e4", ".AABB...CC...XXDEF...DEF.G..H..G..H.", 6, "easy"),

  p("d-em1", "..AA..BBCCC...XXDEFF..DE.GHHII.G.JJJ", 7, "easy-medium"),
  p("d-em2", "AAABBC...D.CXX.DEF..GGEFH..IIIH.....", 8, "easy-medium"),
  p("d-em3", "....AABB.CCCD.XXEFD.GHEF..GHII..JJJ.", 9, "easy-medium"),

  p("d-m1", "AABCDD..BC...XXC....EEF.GGHHF....II.", 10, "medium"),
  p("d-m2", "AAB.CCDDB.EEXXB..FGGHHHFIJ...FIJ..KK", 11, "medium"),
  p("d-m3", "ABB..CAD...C.DXXECFFFGE.H..GE.H.IIJJ", 12, "medium"),

  p("d-mh1", "AABCC...BDEEXXBD..FGHHIJFGKKIJ.LL...", 14, "medium-hard"),
  p("d-mh2", ".ABB...ACDDEXXCFGEHH.FG.I.JJK.I...K.", 15, "medium-hard"),
  p("d-mh3", ".AAA....BCDEXXBCDE.FFFGHIJJ.GHI..KKK", 17, "medium-hard"),

  p("d-h1", "...A.B..CADBXXCAD...E.DFGHEIIFGHJJ..", 18, "hard"),
  p("d-h2", "AAB..C..BDECXXFDEC.GF.E..G.HII.JJHKK", 19, "hard"),
  p("d-h3", "AABBBCDEEFGCDXXFG.HHII.J..KLLJ..KMMM", 21, "hard"),

  p("d-x1", "A.BB..ACCCDEXXFGDEHIFG..HI.JJKH....K", 25, "expert"),
];

export const PRACTICE_PUZZLES: Puzzle[] = [
  p("p1", "AAA.B.....B..CXXB..CDDD....EEE......", 5, "easy"),
  p("p2", "..A..B..A..BC.XX.BC.D.EEC.DF..GG.FHH", 6, "easy"),
  p("p3", "AAAB.....BC..XXBC....DD..EEFFG..HHHG", 7, "easy-medium"),
  p("p4", ".AAB..CC.B..DXXBE.D...E.FGGG..F.HHII", 8, "easy-medium"),
  p("p5", "AA...BCCDD.BXXE..BF.E.GGF.EH..II.HJJ", 9, "easy-medium"),
  p("p6", "....AB.CC.ABD.XXAED..FFE..G.HH..GII.", 10, "medium"),
  p("p7", ".ABCC..ABD.EXXBD.E.FFGGG.HHIIIJJJ...", 12, "medium"),
  p("p8", "ABC.DDABCEFG.XXEFG..HI.J..HI.J..KK..", 13, "medium"),
  p("p9", "..A.B...A.B.XXCD..E.CD.FEGGHIF...HIF", 14, "medium-hard"),
  p("p10", ".AAA.B..CDEBXXCDE...F.GG..FHHI..JJJI", 17, "medium-hard"),
  p("p11", "ABCDDEABCFGE.XXFGHIIJKKH..JLM....LM.", 19, "hard"),
  p("p12", "A.BBC.ADD.C.XXEF.G..EF.GHHHIIG.JJKKK", 24, "expert"),
];

export const ALL_PUZZLES = [...DAILY_POOL, ...PRACTICE_PUZZLES];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  "easy-medium": "Easy–Medium",
  medium: "Medium",
  "medium-hard": "Medium–Hard",
  hard: "Hard",
  expert: "Expert",
};
