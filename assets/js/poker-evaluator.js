/**
 * Texas Hold'em Hand Evaluator & Card Deck Generator for Bot Bandar
 */

const SUITS = [
    { code: 's', symbol: '♠', name: 'Spade', color: 'black' },
    { code: 'h', symbol: '♥', name: 'Heart', color: 'red' },
    { code: 'd', symbol: '♦', name: 'Diamond', color: 'red' },
    { code: 'c', symbol: '♣', name: 'Club', color: 'black' }
];

const VALUES = [
    { val: 2, label: '2' },
    { val: 3, label: '3' },
    { val: 4, label: '4' },
    { val: 5, label: '5' },
    { val: 6, label: '6' },
    { val: 7, label: '7' },
    { val: 8, label: '8' },
    { val: 9, label: '9' },
    { val: 10, label: '10' },
    { val: 11, label: 'J' },
    { val: 12, label: 'Q' },
    { val: 13, label: 'K' },
    { val: 14, label: 'A' }
];

// Generate standard 52-card deck
function createDeck() {
    const deck = [];
    for (const s of SUITS) {
        for (const v of VALUES) {
            deck.push({
                suit: s.code,
                symbol: s.symbol,
                color: s.color,
                val: v.val,
                label: v.label,
                id: `${v.label}${s.code}`
            });
        }
    }
    return deck;
}

// Fisher-Yates Shuffle
function shuffleDeck(deck) {
    const d = [...deck];
    for (let i = d.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
}

// Evaluate 7 cards to find the best 5-card poker hand
// Hand Ranks:
// 9: Straight Flush / Royal Flush
// 8: Four of a Kind
// 7: Full House
// 6: Flush
// 5: Straight
// 4: Three of a Kind
// 3: Two Pair
// 2: One Pair
// 1: High Card
function evaluate7Cards(cards) {
    if (!cards || cards.length < 5) {
        return { rank: 0, rankName: 'Kartu Belum Lengkap', score: 0 };
    }

    // Sort descending by card value
    const sorted = [...cards].sort((a, b) => b.val - a.val);

    // Group by value and suit
    const valueCounts = {};
    const suitCards = { s: [], h: [], d: [], c: [] };

    sorted.forEach(c => {
        valueCounts[c.val] = (valueCounts[c.val] || 0) + 1;
        suitCards[c.suit].push(c);
    });

    // Check Flush
    let flushSuit = null;
    for (const s in suitCards) {
        if (suitCards[s].length >= 5) {
            flushSuit = s;
            break;
        }
    }

    // Check Straight Flush (including Royal Flush)
    if (flushSuit) {
        const sfCards = suitCards[flushSuit];
        const sfValues = Array.from(new Set(sfCards.map(c => c.val)));
        // Check Ace-low straight A,2,3,4,5
        if (sfValues.includes(14)) sfValues.push(1);

        for (let i = 0; i <= sfValues.length - 5; i++) {
            if (
                sfValues[i] - 1 === sfValues[i + 1] &&
                sfValues[i + 1] - 1 === sfValues[i + 2] &&
                sfValues[i + 2] - 1 === sfValues[i + 3] &&
                sfValues[i + 3] - 1 === sfValues[i + 4]
            ) {
                const high = sfValues[i];
                if (high === 14) {
                    return { rank: 9, rankName: 'Royal Flush', score: 9000000 + high };
                }
                return { rank: 9, rankName: `Straight Flush (${cardLabel(high)} High)`, score: 9000000 + high };
            }
        }
    }

    // Check Four of a Kind
    for (const val in valueCounts) {
        if (valueCounts[val] === 4) {
            const quadVal = parseInt(val);
            const kicker = sorted.find(c => c.val !== quadVal)?.val || 0;
            return {
                rank: 8,
                rankName: `Four of a Kind (${cardLabel(quadVal)}s)`,
                score: 8000000 + quadVal * 100 + kicker
            };
        }
    }

    // Check Full House (Three of a kind + Pair)
    let tripVal = null;
    let pairVal = null;
    const sortedVals = Object.keys(valueCounts).map(Number).sort((a, b) => b - a);

    for (const val of sortedVals) {
        if (valueCounts[val] >= 3 && tripVal === null) {
            tripVal = val;
        } else if (valueCounts[val] >= 2 && pairVal === null) {
            pairVal = val;
        }
    }

    if (tripVal !== null && pairVal !== null) {
        return {
            rank: 7,
            rankName: `Full House (${cardLabel(tripVal)}s full of ${cardLabel(pairVal)}s)`,
            score: 7000000 + tripVal * 100 + pairVal
        };
    }

    // Check Flush
    if (flushSuit) {
        const top5 = suitCards[flushSuit].slice(0, 5);
        const score = 6000000 + top5[0].val * 10000 + top5[1].val * 1000 + top5[2].val * 100 + top5[3].val * 10 + top5[4].val;
        return {
            rank: 6,
            rankName: `Flush (${cardLabel(top5[0].val)} High)`,
            score: score
        };
    }

    // Check Straight
    const uniqueVals = Array.from(new Set(sorted.map(c => c.val)));
    if (uniqueVals.includes(14)) uniqueVals.push(1); // Ace low

    for (let i = 0; i <= uniqueVals.length - 5; i++) {
        if (
            uniqueVals[i] - 1 === uniqueVals[i + 1] &&
            uniqueVals[i + 1] - 1 === uniqueVals[i + 2] &&
            uniqueVals[i + 2] - 1 === uniqueVals[i + 3] &&
            uniqueVals[i + 3] - 1 === uniqueVals[i + 4]
        ) {
            const high = uniqueVals[i];
            return {
                rank: 5,
                rankName: `Straight (${cardLabel(high)} High)`,
                score: 5000000 + high
            };
        }
    }

    // Check Three of a Kind
    if (tripVal !== null) {
        const kickers = sorted.filter(c => c.val !== tripVal).slice(0, 2);
        const score = 4000000 + tripVal * 10000 + (kickers[0]?.val || 0) * 100 + (kickers[1]?.val || 0);
        return {
            rank: 4,
            rankName: `Three of a Kind (${cardLabel(tripVal)}s)`,
            score: score
        };
    }

    // Check Two Pair
    const pairs = sortedVals.filter(v => valueCounts[v] >= 2);
    if (pairs.length >= 2) {
        const highPair = pairs[0];
        const lowPair = pairs[1];
        const kicker = sorted.find(c => c.val !== highPair && c.val !== lowPair)?.val || 0;
        return {
            rank: 3,
            rankName: `Two Pair (${cardLabel(highPair)}s and ${cardLabel(lowPair)}s)`,
            score: 3000000 + highPair * 10000 + lowPair * 100 + kicker
        };
    }

    // Check One Pair
    if (pairs.length === 1) {
        const pair = pairs[0];
        const kickers = sorted.filter(c => c.val !== pair).slice(0, 3);
        const score = 2000000 + pair * 100000 + (kickers[0]?.val || 0) * 1000 + (kickers[1]?.val || 0) * 100 + (kickers[2]?.val || 0);
        return {
            rank: 2,
            rankName: `One Pair (${cardLabel(pair)}s)`,
            score: score
        };
    }

    // High Card
    const top5 = sorted.slice(0, 5);
    const score = 1000000 + (top5[0]?.val || 0) * 10000 + (top5[1]?.val || 0) * 1000 + (top5[2]?.val || 0) * 100 + (top5[3]?.val || 0) * 10 + (top5[4]?.val || 0);
    return {
        rank: 1,
        rankName: `High Card (${cardLabel(top5[0].val)})`,
        score: score
    };
}

function cardLabel(val) {
    if (val === 14) return 'Ace';
    if (val === 13) return 'King';
    if (val === 12) return 'Queen';
    if (val === 11) return 'Jack';
    if (val === 1) return '5'; // for wheel straight
    return val.toString();
}
