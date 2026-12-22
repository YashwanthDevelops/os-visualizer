#include <stdio.h>
// Nonpreemptive policies. Break ties by input row.
int main(void) {
    int time = 0, completed = 0;
    while (completed < n) {
        int pick = -1, soonest = 1000, best = 1000;
        for (int i = 0; i < n; ++i) {
            if (!burst[i]) continue;
            if (arrival[i] > time) {
                if (arrival[i] < soonest) soonest = arrival[i];
                continue;
            }
            int score = policy == 0 ? arrival[i] :
                        policy == 1 ? burst[i] : priority[i];
            if (score < best) {
                pick = i;
                best = score;
            }
        }
        if (pick < 0) {
            printf("%d %d 0 0\n", time, soonest);
            time = soonest;
            continue;
        }
        int end = time + burst[pick];
        printf("%d %d %d 0\n", time, end, id[pick]);
        time = end;
        burst[pick] = 0;
        completed++;
    }
    return 0;
}
